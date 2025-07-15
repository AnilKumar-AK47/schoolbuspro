import { useState, useEffect, useCallback, useRef } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { toCamelCase } from '@/lib/utils';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  phone?: string;
  createdAt: string;
  updatedAt: string;
  role: 'super_admin' | 'admin' | 'branch_manager' | 'parent_student';
  branchId?: string | null;
  organizationId: string; // ✅ NEW FIELD
}

export const useAuth = () => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const profileRef = useRef<UserProfile | null>(null);
  const isSigningUpRef = useRef(false);

  // Memoized profile comparison to prevent unnecessary updates
  const isProfileDifferent = useCallback((newProfile: UserProfile | null, currentProfile: UserProfile | null) => {
    if (!newProfile && !currentProfile) return false;
    if (!newProfile || !currentProfile) return true;
    
    return (
      newProfile.id !== currentProfile.id ||
      newProfile.fullName !== currentProfile.fullName ||
      newProfile.role !== currentProfile.role ||
      newProfile.branchId !== currentProfile.branchId ||
      newProfile.email !== currentProfile.email
    );
  }, []);

  // Memoized profile fetching function
  const fetchProfile = useCallback(async (userId: string) => {
    try {
      console.log('Fetching profile for user ID:', userId);

      const { data: profileData, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle(); // Use maybeSingle() instead of single() to handle no results gracefully

      if (error) {
        console.error('Error fetching profile:', error);
        return null;
      }

      if (!profileData) {
        console.warn('No profile found for user:', userId);
        // Try to create profile if it doesn't exist (fallback mechanism)
        await createMissingProfile(userId);
        return null;
      }

      console.log('Profile fetched successfully:', profileData);
      return toCamelCase(profileData) as UserProfile;
    } catch (error) {
      console.error('Profile fetch error:', error);
      return null;
    }
  }, []);

  // Fallback function to create missing profile
  const createMissingProfile = useCallback(async (userId: string) => {
    try {
      console.log('Attempting to create missing profile for user:', userId);

      // Get user data from auth
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user || user.id !== userId) {
        console.error('Cannot get user data for profile creation:', userError);
        return;
      }

      // Create basic profile
      const { error: insertError } = await supabase
        .from('profiles')
        .insert({
          id: userId,
          email: user.email || '',
          full_name: user.user_metadata?.full_name || user.email || 'Unknown User',
          role: user.user_metadata?.role || 'parent_student',
          branch_id: user.user_metadata?.branch_id || null,
          organization_id: user.user_metadata?.organization_id || null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        });

      if (insertError) {
        console.error('Error creating missing profile:', insertError);
      } else {
        console.log('Successfully created missing profile for user:', userId);
      }
    } catch (error) {
      console.error('Error in createMissingProfile:', error);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    
    // Set up auth state listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (!isMounted) return;
        
        // Skip auth state changes during signup to prevent jerking
        if (isSigningUpRef.current) {
          console.log('Skipping auth state change during signup');
          return;
        }
        
        setSession(session);
        setUser(session?.user ?? null);
        
        if (session?.user) {
          // Use requestAnimationFrame to defer profile fetching and prevent blocking
          requestAnimationFrame(async () => {
            if (!isMounted) return;

            let newProfile = await fetchProfile(session.user.id);

            // If profile not found, wait a bit and try again (for newly created users)
            if (!newProfile && session.user) {
              console.log('Profile not found, retrying in 1 second...');
              await new Promise(resolve => setTimeout(resolve, 1000));
              if (isMounted) {
                newProfile = await fetchProfile(session.user.id);
              }
            }

            if (isMounted && newProfile) {
              // Only update if profile has actually changed
              if (isProfileDifferent(newProfile, profileRef.current)) {
                profileRef.current = newProfile;
                setProfile(newProfile);
              }
            }

            if (isMounted) {
              setLoading(false);
            }
          });
        } else {
          if (isMounted) {
            setProfile(null);
            profileRef.current = null;
            setLoading(false);
          }
        }
      }
    );

    // Check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!isMounted) return;
      
      setSession(session);
      setUser(session?.user ?? null);
      
      if (!session) {
        setLoading(false);
      } else {
        // Fetch profile for existing session
        requestAnimationFrame(async () => {
          if (!isMounted) return;

          let newProfile = await fetchProfile(session.user.id);

          // If profile not found, wait a bit and try again (for newly created users)
          if (!newProfile && session.user) {
            console.log('Initial profile not found, retrying in 1 second...');
            await new Promise(resolve => setTimeout(resolve, 1000));
            if (isMounted) {
              newProfile = await fetchProfile(session.user.id);

              // If still not found after retry, attempt to create it
              if (!newProfile) {
                console.log('Profile still not found after retry, attempting to create...');
                await createMissingProfile(session.user.id);
                if (isMounted) {
                  newProfile = await fetchProfile(session.user.id);
                }
              }
            }
          }

          if (isMounted && newProfile) {
            profileRef.current = newProfile;
            setProfile(newProfile);
          }

          if (isMounted) {
            setLoading(false);
          }
        });
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [fetchProfile, isProfileDifferent, createMissingProfile]);

  const signIn = async (email: string, password: string) => {
    return supabase.auth.signInWithPassword({
      email,
      password,
    });
  };

  const signUp = async (email: string, password: string, fullName: string, branchId: string, organizationId: string, role?: string) => {
    // Set flag to prevent auth state changes during signup
    isSigningUpRef.current = true;

    try {
      console.log('SignUp called with:', { email, fullName, branchId, organizationId, role });

      // Store current session to restore it later
      const { data: currentSession, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) {
        console.error('Error getting current session:', sessionError);
      }

      // Create user without auto-confirmation and without auto-signin
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth`,
          data: {
            full_name: fullName,
            branch_id: branchId,
            organization_id: organizationId,
            role: role
          }
        }
      });

      if (error) {
        console.error('SignUp error:', error);
        return { data: { user: null, session: null }, error };
      }

      // If signup was successful and we had a current session, restore it immediately
      if (data.user && currentSession?.session) {
        // Use a more stable approach to restore session
        try {
          await supabase.auth.setSession(currentSession.session);
        } catch (restoreError) {
          console.warn('Session restore warning:', restoreError);
          // Don't fail the signup if session restore fails
        }
      }

      // Return success without the new user's session
      return { data: { user: null, session: null }, error: null };
    } finally {
      // Reset flag after signup process is complete
      setTimeout(() => {
        isSigningUpRef.current = false;
      }, 100); // Small delay to ensure all auth state changes are processed
    }
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (!error) {
      setUser(null);
      setSession(null);
      setProfile(null);
      profileRef.current = null;
      window.location.href = '/auth';
    }
    return { error };
  };

  return {
    user,
    session,
    profile,
    loading,
    signIn,
    signUp,
    signOut,
    isAuthenticated: !!user
  };
};
