import { IconLogout } from "@tabler/icons-react";
import { logoutAction } from "@/actions/auth";

export default function LogoutButton() {
  return (
    <form action={logoutAction}>
      <button
        type="submit"
        className="flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/50"
      >
        <IconLogout size={18} />
        Logout
      </button>
    </form>
  );
}
