import Link from "next/link";

export default function Home() {
  return (
    <div className="min-h-screen bg-base-200">
      <div className="navbar bg-base-100 shadow-lg">
        <div className="flex-1">
          <a className="btn btn-ghost text-xl">Email Broadcast Tool</a>
        </div>
      </div>
      <div className="hero min-h-[calc(100vh-4rem)]">
        <div className="hero-content text-center">
          <div className="max-w-md">
            <h1 className="text-5xl font-bold">Welcome</h1>
            <p className="py-6">
              Manage your email campaigns and send broadcasts to your audience.
            </p>
            <Link href="/campaigns" className="btn btn-primary">
              View Campaigns
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
