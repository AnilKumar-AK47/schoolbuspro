
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      }
    )

    const dummyUsers = [
      {
        email: 'admin@gmail.com',
        password: '111111',
        full_name: 'System Administrator',
        role: 'admin'
      },
      {
        email: 'branchmanager1@gmail.com',
        password: '111111',
        full_name: 'Branch Manager 1',
        role: 'branch_manager'
      },
      {
        email: 'branchmanager2@gmail.com',
        password: '111111',
        full_name: 'Branch Manager 2',
        role: 'branch_manager'
      }
    ]

    const results = []

    for (const user of dummyUsers) {
      // Create user in auth
      const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
        email: user.email,
        password: user.password,
        email_confirm: true,
        user_metadata: {
          full_name: user.full_name,
          role: user.role
        }
      })

      if (authError) {
        console.error(`Error creating user ${user.email}:`, authError)
        results.push({ email: user.email, success: false, error: authError.message })
        continue
      }

      // Create profile
      const { error: profileError } = await supabaseAdmin
        .from('profiles')
        .insert({
          id: authData.user.id,
          email: user.email,
          full_name: user.full_name,
          role: user.role
        })

      if (profileError) {
        console.error(`Error creating profile for ${user.email}:`, profileError)
        results.push({ email: user.email, success: false, error: profileError.message })
      } else {
        results.push({ email: user.email, success: true })
      }
    }

    return new Response(
      JSON.stringify({ results }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      },
    )
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      },
    )
  }
})
