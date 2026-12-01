import './globals.css';

export const metadata = {
  title: 'Codeforces Problem Filter & Multi-User Tracker | CF Filter',
  description:
    'Filter Codeforces problems by rating (800–3500), division (Div 1–4, Educational), tags & year. Track solved and unsolved problems for up to 7 users.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
