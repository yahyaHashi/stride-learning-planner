export type LearnerProfile = { id: string; display_name: string; bio: string; interests: string[] };
export const profileInterestLabels: Record<string,string> = { technology:"Computer Science", design:"Arts and Humanities", business:"Business", languages:"Language Learning", science:"Physical Science and Engineering", "personal-growth":"Personal Development" };
export const sampleLearners: LearnerProfile[] = [
  {id:"37000000-0000-4000-8000-000000000001",display_name:"Amina Hassan Ali",bio:"Learning programming and building a steady study habit.",interests:["Computer Science"]},
  {id:"37000000-0000-4000-8000-000000000002",display_name:"Mohamed Abdi Ahmed",bio:"Exploring data skills and learning with study partners.",interests:["Data Science","Computer Science"]},
  {id:"37000000-0000-4000-8000-000000000003",display_name:"Hodan Yusuf Hassan",bio:"Interested in languages, business and lifelong learning.",interests:["Language Learning","Business"]},
  {id:"37000000-0000-4000-8000-000000000004",display_name:"Abdi Mohamed Omar",bio:"Practising new skills one study session at a time.",interests:["Computer Science","Personal Development"]},
  {id:"37000000-0000-4000-8000-000000000005",display_name:"Sahra Ahmed Yusuf",bio:"Learning about design and sharing useful resources.",interests:["Arts and Humanities"]},
  {id:"37000000-0000-4000-8000-000000000006",display_name:"Hassan Ali Mohamed",bio:"Building knowledge in business and data analysis.",interests:["Business","Data Science"]},
];
