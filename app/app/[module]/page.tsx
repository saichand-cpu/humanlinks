import { notFound } from "next/navigation";
import ModuleClient from "./module-client";

const allowed = ["candidates","employers","vacancies","submissions","interviews","placements","invoices","reports"];
export default function RecruitmentModulePage({ params }: { params: { module: string } }) {
  if (!allowed.includes(params.module)) notFound();
  return <ModuleClient module={params.module} />;
}
