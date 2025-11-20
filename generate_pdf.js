const fs = require('fs');
const { exec } = require('child_process');

// Vérifier si md-to-pdf est installé
const checkAndInstall = () => {
  return new Promise((resolve, reject) => {
    exec('npm list md-to-pdf', (error) => {
      if (error) {
        console.log('Installation de md-to-pdf...');
        exec('npm install -g md-to-pdf', (installError) => {
          if (installError) {
            console.log('Échec installation, essai avec npx...');
            resolve(true);
          } else {
            resolve(false);
          }
        });
      } else {
        resolve(false);
      }
    });
  });
};

const generatePDF = async () => {
  const useNpx = await checkAndInstall();

  const command = useNpx
    ? 'npx md-to-pdf GUIDE_CONNEXION_APPAREILS.md --pdf-options \'{"format": "A4", "margin": "20mm"}\''
    : 'md-to-pdf GUIDE_CONNEXION_APPAREILS.md --pdf-options \'{"format": "A4", "margin": "20mm"}\'';

  console.log('Génération du PDF...');

  exec(command, (error, stdout, stderr) => {
    if (error) {
      console.error('Erreur:', error);
      console.log('\nAlternativement, vous pouvez :');
      console.log('1. Ouvrir GUIDE_CONNEXION_APPAREILS.md dans VSCode');
      console.log('2. Utiliser l\'extension "Markdown PDF"');
      console.log('3. Ou copier le contenu dans https://www.markdowntopdf.com/');
      return;
    }

    console.log('✅ PDF généré : GUIDE_CONNEXION_APPAREILS.pdf');
    console.log(stdout);
  });
};

generatePDF();
