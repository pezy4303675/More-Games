import React from "react";

function Privacidade() {
  return (
    <div className="ifo animate-fade-in">
      <h1 className="gamename mb-6">Política de Privacidade</h1>
      
      <div className="space-y-6">
        <section className="transform hover:scale-[1.02] transition-all duration-300">
          <h2 className="tgh text-blue-400 mb-3">Coleta de Dados</h2>
          <p className="tjh">
            No <span className="text-white font-medium">More Games</span>, respeitamos sua privacidade como prioridade.
            Se você entrar com Google, o Firebase recebe os dados básicos autorizados da sua conta, como nome, e-mail e foto.
            Para guardar seu progresso, armazenamos seu ID de jogador, tempo acumulado e um histórico privado dos jogos abertos
            e recompensas resgatadas. O site também usa armazenamento local no navegador para manter preferências e progresso
            enquanto você joga.
          </p>
        </section>

        <section className="transform hover:scale-[1.02] transition-all duration-300">
          <h2 className="tgh text-blue-400 mb-3">Uso e armazenamento das informações</h2>
          <p className="tjh">
            Usamos essas informações para mostrar seu perfil e sincronizar seu progresso entre dispositivos.
            Para encontrar amigos, seu nome, foto e ID de jogador podem ser vistos por pessoas autenticadas que pesquisem
            seu ID ou tenham uma amizade aceite. A participação no ranking é opcional: se ativada, seu nome, foto, ID de
            jogador e tempo acumulado ficam visíveis a usuários autenticados. Seu e-mail e histórico permanecem privados.
            A autenticação e os dados de progresso são processados pelo Firebase/Google, conforme as políticas desses serviços.
          </p>
        </section>

        <section className="transform hover:scale-[1.02] transition-all duration-300">
          <h2 className="tgh text-blue-400 mb-3">Jogos e Anúncios de Terceiros</h2>
          <p className="tjh">
            Alguns jogos e anúncios podem ser fornecidos por terceiros, que podem ter suas próprias
            políticas de privacidade. Recomendamos que você as consulte quando necessário para
            entender melhor como seus dados são tratados por esses parceiros.
          </p>
        </section>

        <section className="transform hover:scale-[1.02] transition-all duration-300">
          <h2 className="tgh text-blue-400 mb-3">Segurança</h2>
          <p className="tjh">
            Nosso site é projetado com sua segurança em mente. No entanto, lembramos que é importante
            nunca compartilhar informações pessoais enquanto joga online. Mantenha seus dados seguros
            e aproveite nossos jogos com tranquilidade.
          </p>
        </section>

        <section className="transform hover:scale-[1.02] transition-all duration-300">
          <h2 className="tgh text-blue-400 mb-3">Atualizações da Política</h2>
          <p className="tjh">
            Esta política pode ser atualizada periodicamente para refletir melhorias em nossas
            práticas de privacidade. Recomendamos que você visite esta página regularmente para
            se manter informado sobre quaisquer mudanças.
          </p>
        </section>

        <div className="mt-8 p-4 bg-blue-600/20 rounded-lg backdrop-blur-sm">
          <p className="tjh text-center">
            Ao usar o More Games, você concorda com nossa Política de Privacidade.
            Se tiver dúvidas, entre em contato conosco através da nossa página de
            <a href="/contacto" className="text-blue-400 hover:text-blue-300 ml-1 transition-colors duration-300">
              Contacto
            </a>.
          </p>
        </div>
      </div>
    </div>
  );
}

export default Privacidade;
  