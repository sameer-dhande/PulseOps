import '../styles/globals.css';
import { useRouter } from 'next/router';
import Layout from '../components/Layout';

const NO_LAYOUT_PAGES = ['/login', '/signup'];

function MyApp({ Component, pageProps }) {
  const router = useRouter();
  const noLayout = NO_LAYOUT_PAGES.includes(router.pathname);

  if (noLayout) {
    return <Component {...pageProps} />;
  }

  return (
    <Layout>
      <Component {...pageProps} />
    </Layout>
  );
}

export default MyApp;
