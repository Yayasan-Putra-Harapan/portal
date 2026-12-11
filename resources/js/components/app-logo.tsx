export default function AppLogo() {
    return (
        <>
            <div className="flex aspect-square size-9 items-center justify-center overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-sidebar-border dark:bg-white/90">
                <img
                    src="/img/logo-yayasan.jpg"
                    alt="Yayasan Putra Harapan"
                    className="size-full object-cover"
                />
            </div>
            <div className="ml-2 grid flex-1 text-left leading-tight">
                <span className="truncate text-sm font-semibold text-sidebar-foreground">
                    Putra Harapan
                </span>
                <span className="truncate text-xs font-medium text-sidebar-foreground/55">
                    Panel Yayasan
                </span>
            </div>
        </>
    );
}
