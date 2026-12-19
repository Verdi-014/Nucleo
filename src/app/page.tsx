import { redirect } from "next/navigation";

// El proxy ya redirige; esto cubre el caso sin proxy.
export default function Root() {
  redirect("/entrar");
}
