import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = { title:'Fasionik® — Independent Streetwear', description:'Streetwear for the side quests, late nights and people who never quite fit one category.' };
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}
