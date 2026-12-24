import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useDemo } from "@/hooks/use-demo";
import { parseDemoRole } from "@/lib/demo-mode";

/** `/demo` opens the sample store straight away. `?role=cashier|manager|admin` picks the view. */
export function DemoEntryPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const role = parseDemoRole(params.get("role")) ?? "manager";
  const { enterDemo } = useDemo();

  useEffect(() => {
    void enterDemo(role).then(() => navigate("/pos", { replace: true }));
  }, [enterDemo, navigate, role]);

  return <div className="grid min-h-dvh place-items-center p-6 text-ink-soft">Opening the demo store...</div>;
}
