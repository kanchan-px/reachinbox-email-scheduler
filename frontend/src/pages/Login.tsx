import { useSearchParams } from "react-router-dom";
import { API_URL } from "../api";

const Login = () => {
  const [params] = useSearchParams();

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="w-96 border border-gray-200 rounded-lg p-10 text-center">
        <h1 className="text-3xl font-semibold mb-6">Login</h1>
        {params.get("login") === "failed" && (
          <p role="alert" className="mb-3 text-xs text-red-500">Google login failed. Please try again.</p>
        )}
        <button
          type="button"
          onClick={() => window.location.assign(`${API_URL}/auth/google`)}
          className="w-full h-10 rounded-lg bg-[#e5f6ed] text-sm hover:bg-[#daf0e4]"
        >
          <span className="font-bold text-[#4285F4] mr-2">G</span>
          Login with Google
        </button>
      </div>
    </div>
  );
};

export default Login;
