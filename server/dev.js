// ローカル開発用: Express を単体で起動する(Cloud Functions 上では index.js が app を公開する)
const app = require('./app');

const port = process.env.PORT || 3000;

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`);
});
