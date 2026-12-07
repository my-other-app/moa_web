import { redirect } from "next/navigation";

/** Home (H1) is wave W6: until it is built, the v2 home opens today's overview. */
export default function V2Home() {
  redirect("/");
}
