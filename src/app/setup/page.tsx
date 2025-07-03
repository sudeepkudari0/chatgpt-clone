import { SetupPinClient } from "@/components/setup/client";

export default async function SetupPinPage({
  searchParams,
}: {
  searchParams: Promise<{ token: string }>;
}) {
  const { token } = await searchParams;
  return <SetupPinClient token={token} />;
}
