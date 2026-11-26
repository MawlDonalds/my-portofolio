export type SkillLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export interface SkillInfo {
    id: string;
    name: string;
    category: string;
    level: SkillLevel;
    projects: number;
}

export const SKILLS_INFO: SkillInfo[] = [
    {
        id: 'javascript',
        name: 'JavaScript',
        category: 'Programming Language',
        level: 'Advanced',
        projects: 14,
    },
    {
        id: 'typescript',
        name: 'TypeScript',
        category: 'Programming Language',
        level: 'Intermediate',
        projects: 8,
    },
    {
        id: 'python',
        name: 'Python',
        category: 'Programming Language',
        level: 'Intermediate',
        projects: 10,
    },
    {
        id: 'nodejs',
        name: 'Node.js',
        category: 'Backend Runtime',
        level: 'Intermediate',
        projects: 9,
    },
    {
        id: 'react',
        name: 'React',
        category: 'UI Library',
        level: 'Advanced',
        projects: 12,
    },
    {
        id: 'laravel',
        name: 'Laravel',
        category: 'Backend Framework',
        level: 'Intermediate',
        projects: 7,
    },
    {
        id: 'docker',
        name: 'Docker',
        category: 'Containerization',
        level: 'Intermediate',
        projects: 5,
    },
    {
        id: 'git',
        name: 'Git',
        category: 'Version Control',
        level: 'Intermediate',
        projects: 16,
    },
    {
        id: 'github',
        name: 'GitHub',
        category: 'Code Hosting Platform',
        level: 'Intermediate',
        projects: 16,
    },
    {
        id: 'postgresql',
        name: 'PostgreSQL',
        category: 'Relational Database',
        level: 'Intermediate',
        projects: 6,
    },
    {
        id: 'mysql',
        name: 'MySQL',
        category: 'Relational Database',
        level: 'Intermediate',
        projects: 8,
    },
    {
        id: 'nextjs',
        name: 'Next.js',
        category: 'React Framework',
        level: 'Intermediate',
        projects: 6,
    },
    {
        id: 'kotlin',
        name: 'Kotlin',
        category: 'Mobile Language',
        level: 'Beginner',
        projects: 3,
    },
    {
        id: 'postman',
        name: 'Postman',
        category: 'API Testing Tool',
        level: 'Intermediate',
        projects: 11,
    },
    {
        id: 'langchain',
        name: 'LangChain',
        category: 'AI Orchestration',
        level: 'Intermediate',
        projects: 4,
    },
    {
        id: 'llm',
        name: 'LLM',
        category: 'Large Language Models',
        level: 'Intermediate',
        projects: 5,
    },
    {
        id: 'ai',
        name: 'AI',
        category: 'Artificial Intelligence',
        level: 'Intermediate',
        projects: 7,
    },
];

export const SKILLS_INFO_BY_ID: Record<string, SkillInfo> = Object.fromEntries(
    SKILLS_INFO.map((item) => [item.id, item])
);