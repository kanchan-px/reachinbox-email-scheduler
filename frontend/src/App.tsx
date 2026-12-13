import {
  BrowserRouter,
  Routes,
  Route,
} from "react-router-dom";

import Login from "./pages/Login";
import Compose from "./pages/Compose";
import EmailDetail from "./pages/EmailDetail";
import DashboardLayout from "./components/DashboardLayout";
import EmailList from "./components/EmailList";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />

        <Route element={<DashboardLayout />}>
          <Route
            path="/dashboard"
            element={<EmailList key="scheduled" view="scheduled" />}
          />

          <Route
            path="/sent"
            element={<EmailList key="sent" view="sent" />}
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