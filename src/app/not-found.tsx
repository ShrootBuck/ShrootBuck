"use client";

import FuzzyText from "~/components/FuzzyText/FuzzyText";
import PageBreadcrumb from "~/components/page-breadcrumb";

export default function NotFound() {
  return (
    <main className="relative container flex min-h-[75dvh] flex-col [&_canvas]:h-auto [&_canvas]:max-w-full">
      <h1 className="sr-only">404: Page not found</h1>
      <PageBreadcrumb page="404" />
      <div className="flex grow flex-col items-center justify-center p-4 text-center">
        <div className="mt-[-2rem] max-w-full overflow-hidden">
          <FuzzyText
            baseIntensity={0.2}
            hoverIntensity={0.5}
            enableHover={true}
            fontSize="clamp(6rem, 15vw, 12rem)"
            fontWeight={900}
          >
            404
          </FuzzyText>
        </div>
        <div className="max-w-full overflow-hidden">
          <FuzzyText
            baseIntensity={0.1}
            hoverIntensity={0.25}
            enableHover={true}
            fontSize="clamp(1.5rem, 5vw, 3rem)"
            fontWeight={700}
          >
            Not Found
          </FuzzyText>
        </div>
      </div>
    </main>
  );
}
