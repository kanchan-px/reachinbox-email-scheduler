import { useState } from "react";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleGoogleLogin = () => {
  const apiUrl =
    import.meta.env.VITE_API_URL ||
    "http://localhost:5000/api";

  window.location.href =
    `${apiUrl}/auth/google`;
};

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();

    console.log({
      email,
      password,
    });
  };

  return (
    <div className="min-h-screen bg-white flex items-center justify-center">
      <div className="w-[396px] border border-gray-200 rounded-lg px-[46px] py-[42px]">
        <h1 className="text-center text-[32px] font-semibold text-[#202124] mb-6">
          Login
        </h1>

        <button
          type="button"
          onClick={handleGoogleLogin}
          className="w-full h-[40px] rounded-[9px] bg-[#e5f6ed] text-[14px] text-[#202124] flex items-center justify-center gap-2 hover:bg-[#daf0e4] transition"
        >
          <span className="font-bold text-[#4285F4]">
            G
          </span>

          <span>Login with Google</span>
        </button>

        <div className="flex items-center gap-4 my-5">
          <div className="h-px flex-1 bg-gray-200" />

          <span className="text-[11px] text-gray-400 whitespace-nowrap">
            or sign up through email
          </span>

          <div className="h-px flex-1 bg-gray-200" />
        </div>

        <form onSubmit={handleLogin}>
          <input
            type="email"
            placeholder="Email ID"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full h-[45px] rounded-[9px] bg-[#f5f7f6] px-4 text-[13px] outline-none placeholder:text-gray-500 focus:ring-1 focus:ring-green-500"
          />

          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full h-[45px] rounded-[9px] bg-[#f5f7f6] px-4 text-[13px] outline-none placeholder:text-gray-500 focus:ring-1 focus:ring-green-500 mt-[10px]"
          />

          <button
            type="submit"
            className="w-full h-[39px] rounded-[9px] bg-[#00b341] text-white text-[13px] mt-[22px] hover:bg-[#00a33b] transition"
          >
            Login
          </button>
        </form>
      </div>
    </div>
  );
};

export default Login;