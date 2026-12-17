import Navbar from './Navbar';

export default function PageShell({ children }) {
  return (
    <div className="app-shell">
      <Navbar />
      <main className="container main-stack animate-in">{children}</main>
    </div>
  );
}