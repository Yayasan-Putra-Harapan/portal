export type PortalContact = {
    office: string;
    phone: string;
    ppdb_phone: string;
    email: string;
    hours: string;
    region: string;
    map_query: string;
    map_note: string | null;
    ppdb_url: string;
};

export type PortalUnit = {
    slug: string;
    level: string;
    name: string;
    ages: string;
    tagline: string;
    description: string;
    programs: string[];
    address: string | null;
    phone: string | null;
    email: string | null;
    website: string | null;
    photo: string;
    photoAlt: string | null;
    caption: string | null;
};

export type PortalProgram = {
    slug: string;
    title: string;
    summary: string | null;
    unit: string | null;
};

export type PortalProgramDetail = PortalProgram & {
    body_html: string;
};

export type PortalPagination = {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
    prev_page_url: string | null;
    next_page_url: string | null;
};
