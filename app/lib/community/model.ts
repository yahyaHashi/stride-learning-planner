export const fields = [
  "Arts and Humanities",
  "Business",
  "Computer Science",
  "Data Science",
  "Health",
  "Information Technology",
  "Language Learning",
  "Math and Logic",
  "Personal Development",
  "Physical Science and Engineering",
  "Social Sciences",
] as const;
export type Circle = {
  id: string;
  owner_id: string;
  name: string;
  topic: string;
  description: string;
  visibility: "public" | "private";
  program_type: "course" | "certificate";
  program_name: string;
  program_url: string | null;
  example?: boolean;
};
export type CommunityPost = {
  id: string;
  circle_id: string;
  user_id: string;
  body: string;
  title?: string;
  kind: string;
  created_at: string;
  parent_id: string | null;
};
export type CommunityResource = {
  id: string;
  circle_id: string;
  user_id?: string;
  title: string;
  kind: string;
  content: string;
  description?: string;
  created_at?: string;
  file_name?: string | null;
  file_type?: string | null;
  file_size?: number | null;
};
export type GroupSession = {
 id:string; circle_id:string; user_id:string; title:string; focus:string; scheduled_at:string; planned_minutes:number; timezone:string; meeting_url:string|null; resource_id:string|null; created_at:string;
};
export type SharedMilestone = {id:string;circle_id:string;user_id:string;title:string;description:string;target_date:string|null;resource_id:string|null;created_at:string};
export type CommunityData = {
 helpful?:{post_id:string|null;resource_id:string|null;count:number;marked:boolean}[];
 group_sessions?: GroupSession[];
 group_attendees?: {session_id:string;user_id:string}[];
 milestones?: SharedMilestone[];
  bookmarks?: { post_id: string; user_id: string }[];
  resource_bookmarks?: { resource_id: string; user_id: string }[];
  circles: Circle[];
  members: { circle_id: string; user_id: string; joined_at?:string; display_name?:string }[];
  posts: CommunityPost[];
  resources: CommunityResource[];
};
export const communityKey = "stride-community-v1";
export const previewOwner = "00000000-0000-4000-8000-000000000001";
export const emptyCommunity: CommunityData = {
  bookmarks: [],
  circles: [],
  members: [],
  posts: [],
  resources: [],
};
const exampleOwner = "00000000-0000-4000-8000-000000000002";
export const previewCommunity: CommunityData = {
  ...emptyCommunity,
  circles: [
    {
      id: "17000000-0000-4000-8000-000000000001",
      owner_id: exampleOwner,
      name: "Somali Computer Science Study Group",
      topic: "Computer Science",
      description: "Explore programming, software, and problem solving.",
      visibility: "public",
      program_type: "course",
      program_name: "Programming foundations",
      program_url: null,
      example: true,
    },
    {
      id: "17000000-0000-4000-8000-000000000002",
      owner_id: exampleOwner,
      name: "Somali Data Science Study Group",
      topic: "Data Science",
      description: "Learn about data, analytics, and AI together.",
      visibility: "public",
      program_type: "certificate",
      program_name: "Data skills",
      program_url: null,
      example: true,
    },
    {
      id: "17000000-0000-4000-8000-000000000003",
      owner_id: exampleOwner,
      name: "Somali Business Study Group",
      topic: "Business",
      description: "Learn about business, careers, and entrepreneurship.",
      visibility: "public",
      program_type: "course",
      program_name: "Business foundations",
      program_url: null,
      example: true,
    },
  ],
};
export function programLabel(circle: Pick<Circle, "program_type">) {
  return circle.program_type === "certificate"
    ? "Professional certificate"
    : "Course";
}
