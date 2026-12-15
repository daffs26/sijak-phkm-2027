import Image from "next/image";

export function JaklingkoIllustration() {
  return (
    <Image
      src="/images/mikrotrans-jaklingko.png"
      alt="Ilustrasi armada Mikrotrans JakLingko"
      width={282}
      height={161}
      priority
      className="mx-auto h-auto w-full max-w-[270px] select-none object-contain"
    />
  );
}
