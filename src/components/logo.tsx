import Link from "next/link";
import Image from "next/image";
import logo from "../../public/brand/logo.png";

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex shrink-0 items-center gap-2 whitespace-nowrap font-semibold tracking-tight text-zinc-900">
      <Image src={logo} alt="" width={28} height={32} priority className="h-8 w-auto drop-shadow-[0_2px_8px_rgba(139,92,246,0.35)]" />
      Uni-Verse
    </Link>
  );
}
