import './globals.css';

export const metadata = {
  title: 'Prospector de Domínios',
  description: 'Consulte informações WHOIS e dados de CNPJ para domínios brasileiros',
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <body>
        {children}
      </body>
    </html>
  );
}
