import { requireRole } from "@/lib/auth";
import { getCatalogue, getDepartments, getCurriculum, getPrograms } from "@/lib/admin-data";
import CatalogueManager from "@/components/admin/catalogue";
import { PageHeader } from "@/components/ui";
import { BookOpen } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function CataloguePage({ searchParams }: { searchParams: Promise<{ new?: string }> }) {
  await requireRole("ADMIN");
  const { new: autoNew } = await searchParams;
  const [courses, departments, curriculum, programs] = await Promise.all([
    getCatalogue(), getDepartments(), getCurriculum(), getPrograms(),
  ]);
  return (
    <div>
      <PageHeader title="Course Catalogue & Curriculum" description="Permanent course definitions reused across offerings, plus program curriculum mapping." icon={<BookOpen />} />
      <CatalogueManager
        courses={courses as any}
        departments={departments as any}
        programs={programs as any}
        curriculum={curriculum as any}
        autoNew={autoNew === "1"}
      />
    </div>
  );
}
