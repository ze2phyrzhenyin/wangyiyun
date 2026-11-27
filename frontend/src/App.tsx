import { HomePage } from "./pages/HomePage";
import { CompactPage } from "./pages/CompactPage";

export default function App() {
  if (new URLSearchParams(window.location.search).get("compact") === "1") {
    return <CompactPage />;
  }
  return <HomePage />;
}
