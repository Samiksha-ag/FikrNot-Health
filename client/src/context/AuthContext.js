import { createContext } from 'react';

// Holds: user, loading, login(), signup(), logout()
// The values are provided by <AuthProvider> and read with useAuth()
const AuthContext = createContext(null);

export default AuthContext;
