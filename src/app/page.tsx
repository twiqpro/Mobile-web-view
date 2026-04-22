import { NewsCarousel } from "@/components/news-carousel";
import { SuspensionStrings } from "@/components/suspension-strings";
import { TopMenuTabs } from "@/components/top-menu-tabs";

export default function Home() {
  return (
    <div className="relative min-h-screen bg-black">
      <div
        className="pointer-events-none fixed inset-0 z-0 opacity-40 [background-image:radial-gradient(circle,rgba(255,255,255,0.18)_1px,transparent_1px)] [background-size:14px_14px]"
        aria-hidden
      />
      <main className="relative z-10 mx-auto flex min-h-screen w-full max-w-[420px] flex-col overflow-hidden px-4 pt-8 pb-6 text-[#f3e8f6]">
        <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-6">
          <header className="flex shrink-0 items-center justify-center">
            <h1 className="m-0 flex items-center justify-center">
              <span className="sr-only">twiQ</span>
              <svg
                width={54}
                height={20}
                viewBox="0 0 54 20"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="h-6 w-auto sm:h-7"
                aria-hidden
              >
                <path
                  d="M8.2251 8.57498H5.4001V13.775C5.4001 14.2083 5.50843 14.525 5.7251 14.725C5.94176 14.925 6.25843 15.0416 6.6751 15.075C7.09176 15.0916 7.60843 15.0833 8.2251 15.05V17.975C6.00843 18.225 4.44176 18.0166 3.5251 17.35C2.6251 16.6833 2.1751 15.4916 2.1751 13.775V8.57498H9.76752e-05V5.47498H2.1751V2.94998L5.4001 1.97497V5.47498H8.2251V8.57498ZM24.7692 5.47498H28.1942L24.2192 17.975H21.1442L18.8442 10.4L16.5442 17.975H13.4692L9.49424 5.47498H12.9192L15.0442 13.15L17.3192 5.47498H20.3692L22.6442 13.175L24.7692 5.47498ZM31.5325 3.97498C30.9992 3.97498 30.5325 3.78331 30.1325 3.39998C29.7492 2.99997 29.5575 2.53331 29.5575 1.99997C29.5575 1.46664 29.7492 0.999975 30.1325 0.599974C30.5325 0.199974 30.9992 -2.54512e-05 31.5325 -2.54512e-05C32.0825 -2.54512e-05 32.5492 0.199974 32.9325 0.599974C33.3325 0.999975 33.5325 1.46664 33.5325 1.99997C33.5325 2.53331 33.3325 2.99997 32.9325 3.39998C32.5492 3.78331 32.0825 3.97498 31.5325 3.97498ZM29.9325 17.975V5.47498H33.1575V17.975H29.9325ZM53.6343 9.22497C53.6343 11.4916 52.9176 13.4583 51.4843 15.125L53.2843 17L50.8343 19.175L48.9343 17.2C47.5843 17.95 46.1176 18.325 44.5343 18.325C42.0176 18.325 39.8759 17.45 38.1093 15.7C36.3426 13.9333 35.4593 11.775 35.4593 9.22497C35.4593 6.67498 36.3426 4.52497 38.1093 2.77497C39.8759 1.00831 42.0176 0.124974 44.5343 0.124974C47.0509 0.124974 49.1926 1.00831 50.9593 2.77497C52.7426 4.52497 53.6343 6.67498 53.6343 9.22497ZM44.5343 14.95C45.1843 14.95 45.8343 14.8416 46.4843 14.625L43.6093 11.625L46.0593 9.44998L49.1343 12.65C49.8343 11.65 50.1843 10.5083 50.1843 9.22497C50.1843 7.55831 49.6426 6.18331 48.5593 5.09997C47.4759 4.01664 46.1343 3.47497 44.5343 3.47497C42.9343 3.47497 41.5926 4.01664 40.5093 5.09997C39.4259 6.18331 38.8843 7.55831 38.8843 9.22497C38.8843 10.875 39.4259 12.2416 40.5093 13.325C41.5926 14.4083 42.9343 14.95 44.5343 14.95Z"
                  fill="url(#twiq-logo-gradient)"
                />
                <defs>
                  <linearGradient
                    id="twiq-logo-gradient"
                    x1="20.1001"
                    y1="-4.02502"
                    x2="21.6001"
                    y2="23.475"
                    gradientUnits="userSpaceOnUse"
                  >
                    <stop stopColor="#D3B9E1" />
                    <stop offset="1" stopColor="#520339" />
                  </linearGradient>
                </defs>
              </svg>
            </h1>
          </header>

          <TopMenuTabs />

          <div className="flex min-h-0 w-full flex-1 flex-col items-center gap-0 leading-none [&>*]:mt-0 [&>*]:ml-0 [&>*]:mr-0">
            <NewsCarousel />
            <SuspensionStrings className="h-auto w-[108px] shrink-0" />
          </div>
        </div>
      </main>
    </div>
  );
}
