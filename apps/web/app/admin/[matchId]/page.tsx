import MatchDetailPage from "@/components/matches/match-detail-page";

interface MatchPageProps {
  params: Promise<{ matchId: string }>;
}

export default function AdminMatchPage(props: MatchPageProps) {
  return <MatchDetailPage params={props.params} />;
}
