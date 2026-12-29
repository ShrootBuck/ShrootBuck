import { ArrowLeft } from "lucide-react";
import Link from "next/link";

type PageBreadcrumbProps = {
  page: string;
  parent?: { href: string; label: string };
  asHeading?: boolean;
};

export default function PageBreadcrumb({
  page,
  parent,
  asHeading = false,
}: PageBreadcrumbProps) {
  const CurrentPage = asHeading ? "h1" : "span";

  return (
    <nav className="page-breadcrumb" aria-label="Breadcrumb">
      <Link href="/" aria-label="Zayd Krunz, back to home">
        <ArrowLeft size={15} aria-hidden="true" />
        Zayd Krunz
      </Link>
      {parent && (
        <div>
          <span aria-hidden="true">/</span>
          <Link href={parent.href}>{parent.label}</Link>
        </div>
      )}
      <div>
        <span aria-hidden="true">/</span>
        <CurrentPage aria-current="page">{page}</CurrentPage>
      </div>
    </nav>
  );
}
