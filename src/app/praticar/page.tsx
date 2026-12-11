import { PracticeHub } from "@/components/Practice";
export const metadata = {
  title: "Praticar e evoluir · NerdOut",
  robots: { index: false, follow: false },
};
export default function Page() {
  return (
    <main>
      <PracticeHub />
    </main>
  );
}
