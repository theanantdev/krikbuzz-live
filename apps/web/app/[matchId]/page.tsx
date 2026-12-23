import MatchDetailPage from "@/components/matches/match-detail-page";

interface MatchPageProps {
  params: Promise<{ matchId: string }>;
}

export default function PublicMatchPage(props: MatchPageProps) {
  return <MatchDetailPage params={props.params} />;
}
