import { FeaturedToolPreviews } from '../components/FeaturedToolPreviews';
import { SectionLandingTemplate } from '../templates/SectionLandingTemplate';

export function ToolsPage() {
  return <SectionLandingTemplate section="tools" afterIntro={<FeaturedToolPreviews />} />;
}
