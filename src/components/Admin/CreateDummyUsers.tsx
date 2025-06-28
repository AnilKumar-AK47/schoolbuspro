
import React, { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import CustomButton from '@/components/UI/CustomButton';
import { UserPlus } from 'lucide-react';

const CreateDummyUsers = () => {
  const [loading, setLoading] = useState(false);

  const createDummyUsers = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('create-dummy-users', {
        body: {}
      });

      if (error) {
        toast.error(`Error: ${error.message}`);
        return;
      }

      const results = data.results;
      const successful = results.filter((r: { success: boolean }) => r.success);
      const failed = results.filter((r: { success: boolean }) => !r.success);

      if (successful.length > 0) {
        toast.success(`Successfully created ${successful.length} dummy users`);
      }

      if (failed.length > 0) {
        failed.forEach((f: { email: string; error: string }) => {
          toast.error(`Failed to create ${f.email}: ${f.error}`);
        });
      }

    } catch (error) {
      console.error('Error creating dummy users:', error);
      toast.error('Failed to create dummy users');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
      <h3 className="text-lg font-medium text-yellow-800 mb-2">Development Helper</h3>
      <p className="text-sm text-yellow-700 mb-4">
        Create dummy users for testing:
        <br />• test@gmail.com
        <br />• demo@gmail.com
        <br />• user@gmail.com
        <br />Password: 111111
      </p>
      <CustomButton
        onClick={createDummyUsers}
        disabled={loading}
        className="bg-yellow-600 hover:bg-yellow-700"
      >
        <UserPlus className="h-4 w-4 mr-2" />
        {loading ? 'Creating...' : 'Create Dummy Users'}
      </CustomButton>
    </div>
  );
};

export default CreateDummyUsers;
