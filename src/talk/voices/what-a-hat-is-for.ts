import said from '../../../story/voices/what-a-hat-is-for/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/what-a-hat-is-for/*.m4a', { eager: true, import: 'default', query: '?url' }) };
