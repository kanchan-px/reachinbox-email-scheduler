import {
  BrowserRouter,
  Routes,
  Route,
} from "react-router-dom";

import Login from "./pages/Login";
import Scheduled from "./pages/Scheduled";
import Sent from "./pages/Sent";
import Compose from "./pages/Compose";
import EmailDetail from "./pages/EmailDetail";
import DashboardLayout from "./components/DashboardLayout";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />

        <Route element={<DashboardLayout />}>
          <Route
            path="/dashboard"
            element={<Scheduled />}
          />

          <Route
            path="/sent"
            element={<Sent />}
          />

          <Route
            path="/compose"
            element={<Compose />}
          />

          <Route
            path="/emails/:id"
            element={<EmailDetail />}
          />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;