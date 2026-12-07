export function isAdminOrLoginPath(pathname: string): {
  isAdminRoute: boolean;
  isLoginPage: boolean;
} {
  return {
    isAdminRoute: pathname === "/admin" || pathname.startsWith("/admin/"),
    isLoginPage: pathname === "/login",
  };
}

export function getAdminAuthRedirect(
  pathname: string,
  isLoggedIn: boolean
): "/login" | "/admin" | null {
  const { isAdminRoute, isLoginPage } = isAdminOrLoginPath(pathname);
  if (isAdminRoute && !isLoggedIn) return "/login";
  if (isLoginPage && isLoggedIn) return "/admin";
  return null;
}
