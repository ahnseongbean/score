import { createBrowserRouter } from "react-router";
import ScoreInput from "./pages/ScoreInput";
import MainDashboard from "./pages/MainDashboard";
import GraphPage from "./pages/GraphPage";

export const router = createBrowserRouter([
  {
    path: "/",
    Component: ScoreInput,
  },
  {
    path: "/dashboard",
    Component: MainDashboard,
  },
  {
    path: "/graph",
    Component: GraphPage,
  },
]);