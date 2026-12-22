import type { Metadata } from 'next';
import './styles.css';
export const metadata: Metadata={title:'Cedar Grove Estate',description:'Estate visitor passes and gate access'};
export default function Layout({children}:{children:React.ReactNode}){
  return <html lang="en"><body>{children}</body></html>;
}
