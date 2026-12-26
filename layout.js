import './globals.css';

export const metadata = {
  title: 'PromptPilot — Turn ideas into powerful prompts',
  description: 'Explain your goal in everyday language and build a clear, ready-to-use AI prompt.'
};

export default function RootLayout({ children }) {
  return <html lang="en"><body>{children}</body></html>;
}
