"use client";

import Link from "next/link";
import { Star } from "lucide-react";
import { PageHeader, EmptyState } from "@/components/ui";
import { ProjectCard } from "@/components/project-ui";
import { useWorkspace } from "@/lib/workspace";

export default function FavoritesPage() {
  const { projects } = useWorkspace();
  const favorites = projects
    .filter((p) => p.favorite && !p.archived)
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at));

  return (
    <div>
      <PageHeader title="Favorites" description="The projects you've starred, kept close." />
      {favorites.length === 0 ? (
        <EmptyState
          icon={<Star className="h-5 w-5" strokeWidth={1.6} />}
          title="No favorites yet"
          body="Open any project and tap the star. It lands here and on your overview."
          action={
            <Link href="/app/projects" className="btn btn-ghost btn-sm">
              Browse projects
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {favorites.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      )}
    </div>
  );
}
