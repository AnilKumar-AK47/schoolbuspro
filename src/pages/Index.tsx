
import React from 'react';
import { Navigate } from 'react-router-dom';

const Index = () => {
  // Redirect to dashboard since we're using a different routing structure
  return <Navigate to="/" replace />;
};

export default Index;
