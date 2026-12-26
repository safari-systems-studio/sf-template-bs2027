import type { Section } from '@safari-systems-studio/template-engine';
import HeroMedia from './HeroMedia.astro';
import HeroText from './HeroText.astro';
import RatingStats from './RatingStats.astro';
import ValueProps from './ValueProps.astro';
import DestinationGrid from './DestinationGrid.astro';
import PackageGrid from './PackageGrid.astro';
import BlogGrid from './BlogGrid.astro';
import AboutTestimonial from './AboutTestimonial.astro';
import CTASection from './CTASection.astro';
import RichText from './RichText.astro';
import PackageDetail from './PackageDetail.astro';
import DestinationDetail from './DestinationDetail.astro';
import BlogDetail from './BlogDetail.astro';

/** 模板唯一真源：13 个 section code → 组件；门禁由 Section['code'] 强制 */
export const sections = {
  heroMedia: HeroMedia,
  heroText: HeroText,
  ratingStats: RatingStats,
  valueProps: ValueProps,
  destinationGrid: DestinationGrid,
  packageGrid: PackageGrid,
  blogGrid: BlogGrid,
  testimonialStats: AboutTestimonial,
  cta: CTASection,
  richText: RichText,
  packageDetail: PackageDetail,
  destinationDetail: DestinationDetail,
  blogDetail: BlogDetail,
} satisfies Record<Section['code'], unknown>;

export default sections;
