/*
 * BEGINNER GUIDE
 *
 * This is the page-level entry point. Next.js calls this function when someone
 * visits the home page. The function returns JSX, which is HTML-like syntax
 * used by React. The Main tag means "render that component."
 *
 * There is intentionally no team logic here. This file only connects the
 * framework's page system to the application's composition component.
 */
/** Framework page entry point. The application's main component lives in main.tsx. */
// This imports a component, hook, icon, type, or helper used in this file.
import { Main } from "@/app/_components/main";

export default function Page() {
  // Return this JSX element as the component's visible output.
  return <Main />;
}
