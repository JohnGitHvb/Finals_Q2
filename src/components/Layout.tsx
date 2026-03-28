import { ReactNode } from "react";
import { useTheme } from "../context/ThemeContext";
import Navbar from "./Navbar";
import ChainStatusBanner from "./ChainStatusBanner";

export default function Layout({ children }: { children: ReactNode }) {
  const { theme } = useTheme();

  return (
    <div className={`theme-${theme}`} style={{ minHeight: "100vh" }}>
      <Navbar />
      <ChainStatusBanner />
      <main className="main-content">{children}</main>
    </div>
  );
}
