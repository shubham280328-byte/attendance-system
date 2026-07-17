import { useLocation } from "wouter";
import { useEffect } from "react";
import { useGetMe } from "@workspace/api-client-react";

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { data: user, isLoading, isError } = useGetMe({ query: { retry: false } });
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!isLoading && (isError || !user)) {
      setLocation("/login");
    }
  }, [isLoading, isError, user, setLocation]);

  if (isLoading) return <div className="min-h-[100dvh] flex items-center justify-center text-muted-foreground">Loading...</div>;
  if (isError || !user) return null;

  return <>{children}</>;
}