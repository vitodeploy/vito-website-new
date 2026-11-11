import { Contributors } from '@/components/landing/contributors';
import { Features } from '@/components/landing/features';
import { Hero } from '@/components/landing/hero';
import { Testimonials } from '@/components/landing/testimonials';
import { Footer } from '@/components/site/footer';
import { Navbar } from '@/components/site/navbar';

export default function Welcome() {
    return (
        <>

            <div className="relative flex min-h-screen flex-col bg-background text-foreground">
                <Navbar transparent />
                <main className="flex-1">
                    <Hero />
                    <Features />
                    <Contributors />
                    <Testimonials />
                </main>
                <Footer />
            </div>
        </>
    );
}
