import Link from 'next/link';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import type { BlogCard } from '@/lib/blog';

export default function BlogCardItem({ post }: { post: BlogCard }) {
  return (
    <Link href={`/${post.slug}`} prefetch={false} className="group flex flex-col">
      <div className="aspect-[16/10] overflow-hidden rounded-[1.5rem] bg-[#e9e6df]">
        {post.cover_image && (
          <img src={post.cover_image} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
        )}
      </div>
      <p className="mt-4 text-sm font-semibold text-brand">
        {post.category || 'Artículo'}
        {post.published_at && (
          <span className="font-normal text-body"> · {format(new Date(post.published_at), "d 'de' MMMM, yyyy", { locale: es })}</span>
        )}
      </p>
      <h3 className="mt-2 font-display text-2xl leading-snug text-ink group-hover:text-brand">{post.title}</h3>
      {post.excerpt && <p className="mt-2 line-clamp-3 text-base leading-relaxed text-body">{post.excerpt}</p>}
    </Link>
  );
}
