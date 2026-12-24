import said from '../../../story/voices/the-man-in-the-tank/said.json';

export default { said, files: import.meta.glob<string>('../../../story/voices/the-man-in-the-tank/*.m4a', { eager: true, import: 'default', query: '?url' }) };
