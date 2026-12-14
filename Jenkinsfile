// Q2.a (alternative) - Jenkins declarative pipeline equivalent to the GitHub Actions workflow.
// Trigger: "Poll SCM / GitHub webhook" on push. Stages mirror the Actions pipeline 1:1.
pipeline {
    agent any
    environment {
        IMAGE = "cats-vs-dogs"
        REGISTRY = "ghcr.io/nneethu"
    }
    stages {
        stage('Checkout') {
            steps { checkout scm }
        }
        stage('Build & Test') {
            steps {
                dir('cats-vs-dogs-app') {
                    sh 'npm install && npm run build && npm test'
                }
            }
        }
        stage('Build Docker Image') {
            steps {
                sh "docker build -t ${IMAGE}:${env.BUILD_NUMBER} -t ${IMAGE}:latest cats-vs-dogs-app"
            }
        }
        stage('Push to Registry') {
            steps {
                withCredentials([string(credentialsId: 'ghcr-token', variable: 'GHCR_TOKEN')]) {
                    sh '''
                      echo $GHCR_TOKEN | docker login ghcr.io -u nneethu --password-stdin
                      docker tag ''' + "${IMAGE}:${env.BUILD_NUMBER} ${REGISTRY}/${IMAGE}:${env.BUILD_NUMBER}" + '''
                      docker push ${REGISTRY}/${IMAGE}:${env.BUILD_NUMBER}
                    '''
                }
            }
        }
        stage('Deploy to Kubernetes') {
            steps {
                sh """
                  kubectl set image deployment/cats-vs-dogs cats-vs-dogs=${REGISTRY}/${IMAGE}:${env.BUILD_NUMBER}
                  kubectl rollout status deployment/cats-vs-dogs
                  kubectl get pods,deployments -l app=cats-vs-dogs
                """
            }
        }
    }
    post {
        success { echo 'CI/CD pipeline succeeded - updated app is running on Kubernetes.' }
        failure { echo 'Pipeline failed - check the stage logs above.' }
    }
}
