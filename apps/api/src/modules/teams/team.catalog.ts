export type Specialty = "batter" | "bowler" | "all-rounder" | "wicketkeeper";
export type Player = { id: string; name: string; specialty: Specialty };
export type Team = { id: string; name: string; players: readonly Player[] };

function team(id: string, name: string, roster: readonly [string, Specialty][]): Team {
  if (roster.length !== 11) throw new Error(`Invalid squad: ${id}`);
  const players = roster.map(([name, specialty], i) => ({
    id: `${id}-${i + 1}`,
    name,
    specialty,
  }));
  if (players.filter((p) => p.specialty === "bowler" || p.specialty === "all-rounder").length < 5) {
    throw new Error(`Five bowling options required: ${id}`);
  }
  return { id, name, players };
}

// Fixed illustrative XI selections; these are NOT current official squads.
export const teams = [
  team("IND", "India", [
    ["Rohit Sharma", "batter"],
    ["Virat Kohli", "batter"],
    ["Suryakumar Yadav", "batter"],
    ["Rishabh Pant", "wicketkeeper"],
    ["Hardik Pandya", "all-rounder"],
    ["Ravindra Jadeja", "all-rounder"],
    ["Axar Patel", "all-rounder"],
    ["Jasprit Bumrah", "bowler"],
    ["Arshdeep Singh", "bowler"],
    ["Kuldeep Yadav", "bowler"],
    ["Mohammed Siraj", "bowler"],
  ]),
  team("AUS", "Australia", [
    ["Travis Head", "batter"],
    ["David Warner", "batter"],
    ["Mitchell Marsh", "all-rounder"],
    ["Glenn Maxwell", "all-rounder"],
    ["Marcus Stoinis", "all-rounder"],
    ["Tim David", "batter"],
    ["Matthew Wade", "wicketkeeper"],
    ["Pat Cummins", "bowler"],
    ["Mitchell Starc", "bowler"],
    ["Adam Zampa", "bowler"],
    ["Josh Hazlewood", "bowler"],
  ]),
  team("ENG", "England", [
    ["Jos Buttler", "wicketkeeper"],
    ["Phil Salt", "batter"],
    ["Harry Brook", "batter"],
    ["Liam Livingstone", "all-rounder"],
    ["Moeen Ali", "all-rounder"],
    ["Sam Curran", "all-rounder"],
    ["Ben Stokes", "all-rounder"],
    ["Jofra Archer", "bowler"],
    ["Adil Rashid", "bowler"],
    ["Mark Wood", "bowler"],
    ["Reece Topley", "bowler"],
  ]),
  team("NZ", "New Zealand", [
    ["Finn Allen", "batter"],
    ["Devon Conway", "wicketkeeper"],
    ["Kane Williamson", "batter"],
    ["Daryl Mitchell", "batter"],
    ["Glenn Phillips", "all-rounder"],
    ["Mitchell Santner", "all-rounder"],
    ["Michael Bracewell", "all-rounder"],
    ["Tim Southee", "bowler"],
    ["Trent Boult", "bowler"],
    ["Lockie Ferguson", "bowler"],
    ["Ish Sodhi", "bowler"],
  ]),
  team("SA", "South Africa", [
    ["Quinton de Kock", "wicketkeeper"],
    ["Reeza Hendricks", "batter"],
    ["Aiden Markram", "all-rounder"],
    ["Heinrich Klaasen", "batter"],
    ["David Miller", "batter"],
    ["Tristan Stubbs", "batter"],
    ["Marco Jansen", "all-rounder"],
    ["Kagiso Rabada", "bowler"],
    ["Anrich Nortje", "bowler"],
    ["Tabraiz Shamsi", "bowler"],
    ["Keshav Maharaj", "bowler"],
  ]),
  team("PAK", "Pakistan", [
    ["Mohammad Rizwan", "wicketkeeper"],
    ["Babar Azam", "batter"],
    ["Fakhar Zaman", "batter"],
    ["Iftikhar Ahmed", "all-rounder"],
    ["Shadab Khan", "all-rounder"],
    ["Imad Wasim", "all-rounder"],
    ["Mohammad Nawaz", "all-rounder"],
    ["Shaheen Shah Afridi", "bowler"],
    ["Haris Rauf", "bowler"],
    ["Naseem Shah", "bowler"],
    ["Mohammad Amir", "bowler"],
  ]),
  team("SL", "Sri Lanka", [
    ["Pathum Nissanka", "batter"],
    ["Kusal Mendis", "wicketkeeper"],
    ["Kusal Perera", "batter"],
    ["Charith Asalanka", "batter"],
    ["Dhananjaya de Silva", "all-rounder"],
    ["Dasun Shanaka", "all-rounder"],
    ["Wanindu Hasaranga", "all-rounder"],
    ["Maheesh Theekshana", "bowler"],
    ["Matheesha Pathirana", "bowler"],
    ["Dilshan Madushanka", "bowler"],
    ["Nuwan Thushara", "bowler"],
  ]),
  team("BAN", "Bangladesh", [
    ["Litton Das", "wicketkeeper"],
    ["Tanzid Hasan", "batter"],
    ["Najmul Hossain Shanto", "batter"],
    ["Towhid Hridoy", "batter"],
    ["Mahmudullah", "all-rounder"],
    ["Shakib Al Hasan", "all-rounder"],
    ["Mahedi Hasan", "all-rounder"],
    ["Taskin Ahmed", "bowler"],
    ["Mustafizur Rahman", "bowler"],
    ["Rishad Hossain", "bowler"],
    ["Shoriful Islam", "bowler"],
  ]),
  team("WI", "West Indies", [
    ["Brandon King", "batter"],
    ["Johnson Charles", "batter"],
    ["Nicholas Pooran", "wicketkeeper"],
    ["Rovman Powell", "batter"],
    ["Shimron Hetmyer", "batter"],
    ["Andre Russell", "all-rounder"],
    ["Romario Shepherd", "all-rounder"],
    ["Jason Holder", "all-rounder"],
    ["Akeal Hosein", "bowler"],
    ["Alzarri Joseph", "bowler"],
    ["Gudakesh Motie", "bowler"],
  ]),
  team("AFG", "Afghanistan", [
    ["Rahmanullah Gurbaz", "wicketkeeper"],
    ["Ibrahim Zadran", "batter"],
    ["Najibullah Zadran", "batter"],
    ["Azmatullah Omarzai", "all-rounder"],
    ["Mohammad Nabi", "all-rounder"],
    ["Karim Janat", "all-rounder"],
    ["Gulbadin Naib", "all-rounder"],
    ["Rashid Khan", "bowler"],
    ["Mujeeb Ur Rahman", "bowler"],
    ["Fazalhaq Farooqi", "bowler"],
    ["Naveen-ul-Haq", "bowler"],
  ]),
] as const;

export const teamIds = teams.map((t) => t.id);
export function getTeam(id: string): Team {
  const found = teams.find((t) => t.id === id);
  if (!found) throw new Error(`Unknown catalogue team: ${id}`);
  return found;
}
export function randomTeams(): [string, string] {
  const a = Math.floor(Math.random() * teams.length);
  let b = Math.floor(Math.random() * (teams.length - 1));
  if (b >= a) b++;
  if (b < 0 || b >= teams.length) throw new Error(`Invalid random team selection: ${a}, ${b}`);
  const teamA = teams[a];
  const teamB = teams[b];
  if (!teamA || !teamB) throw new Error(`Invalid random team selection: ${a}, ${b}`);
  return [teamA.id, teamB.id];
}
