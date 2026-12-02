import Link from "next/link";
import { Header } from "@/components/header";

export default function NotFound() {
  return (
    <>
      <Header />
      <main className="flex-1 container-x py-24 text-center">
        <span className="stamp text-rose text-xl">not found</span>
        <h1 className="display text-6xl mt-8">Nothing on file here.</h1>
        <p className="mt-3 text-muted">The link may be mistyped, or the kit was created on another deployment.</p>
        <Link href="/start" className="btn btn-saffron mt-8">Make a new brand kit →</Link>
      </main>
    </>
  );
}
