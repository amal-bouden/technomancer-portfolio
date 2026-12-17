import { CaseStudy, caseStudyMetadata, caseStudyParams } from "@/components/CaseStudy";

export const generateStaticParams = caseStudyParams;
export const dynamicParams = false;

export function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  return caseStudyMetadata("en", params);
}

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return <CaseStudy lang="en" params={params} />;
}
