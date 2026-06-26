import { redirect } from "next/navigation";

export default function AddCategoryRedirectPage() {
  redirect("/dashboard/category");
}
